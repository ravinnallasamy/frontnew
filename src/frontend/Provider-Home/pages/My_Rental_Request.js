import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import API_CONFIG from '../../../config/api';
import '../../../Designs/MyRentalRequest.css';
import ProviderHero from '../components/ProviderHero';
import { FiCheckCircle, FiX, FiHome, FiRefreshCw } from 'react-icons/fi';
import { FaClipboardList } from 'react-icons/fa';

export default function MyRentalRequest() {
  const [requests, setRequests] = useState([]);
  const [providerId, setProviderId] = useState("");
  const [userMap, setUserMap] = useState({});
  const [equipmentMap, setEquipmentMap] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    console.log('👤 Current user:', user);
    
    // Try different possible ID fields
    const userProviderId = user._id || user.id || user.providerId;
    
    if (userProviderId) {
      setProviderId(userProviderId);
      console.log('✅ Provider ID set:', userProviderId);
    } else {
      alert("Please login as a provider.");
      navigate("/signin/provider");
    }
  }, [navigate]);

  const fetchData = useCallback(async () => {
    if (!providerId) return;
    
    try {
      setRefreshing(true);
      console.log('🔍 Fetching data for provider:', providerId);

      // Fetch requests
      const reqRes = await axios.get(API_CONFIG.getRequestUrl());
      console.log('📦 All requests:', reqRes.data);

      // Fetch equipment
      const equipmentRes = await axios.get(API_CONFIG.getEquipmentUrl());
      console.log('🔧 All equipment:', equipmentRes.data);

      // Handle different response structures
      const allRequests = Array.isArray(reqRes.data) ? reqRes.data : 
                         reqRes.data.data ? reqRes.data.data : 
                         reqRes.data.requests ? reqRes.data.requests : [];

      const allEquipment = Array.isArray(equipmentRes.data) ? equipmentRes.data : 
                          equipmentRes.data.data ? equipmentRes.data.data : 
                          equipmentRes.data.equipments ? equipmentRes.data.equipments : [];

      // Create user map
      const reqUserMap = {};
      allRequests.forEach(r => {
        const customerId = String(r.customerId || r.customer?._id || r.customer?.id);
        if (customerId) {
          reqUserMap[customerId] = {
            mobile: r.customerMobile || r.customer?.phone,
            name: r.customerName || r.customer?.name
          };
        }
      });
      setUserMap(reqUserMap);

      // Create equipment map
      const eqMap = {};
      allEquipment.forEach(equip => {
        const equipId = equip._id || equip.id;
        if (equipId) {
          eqMap[equipId] = equip;
        }
      });
      setEquipmentMap(eqMap);

      // Filter requests for this provider - check multiple possible provider ID fields
      const filtered = allRequests.filter(req => {
        const reqProviderId = String(req.providerId || req.provider?._id || req.provider?.id);
        const currentProviderId = String(providerId);
        
        console.log(`🔍 Comparing: Request Provider ${reqProviderId} vs Current Provider ${currentProviderId}`);
        
        return reqProviderId === currentProviderId;
      });

      console.log(`✅ Filtered ${filtered.length} requests for provider ${providerId}`);
      console.log('📋 Filtered requests:', filtered);

      setRequests(filtered);
    } catch (err) {
      console.error("❌ Error fetching data:", err);
      alert("Failed to load requests. Please check your connection.");
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, [providerId]);

  useEffect(() => {
    if (providerId) {
      fetchData();
    }
  }, [providerId, fetchData]);

  const updateStatus = async (id, newStatus) => {
    try {
      console.log(`🔄 Updating request ${id} to status: ${newStatus}`);
      
      const request = requests.find(req => req._id === id || req.id === id);
      if (!request) {
        alert("Request not found in local data!");
        return;
      }

      // Update data - use PUT which works
      const updateData = {
        status: newStatus,
        responseDate: new Date().toISOString(),
        responseMessage: newStatus === "approved"
          ? "Your request has been approved. Equipment will be delivered as scheduled."
          : "Your request has been rejected. Please try another equipment or contact the provider."
      };

      const requestId = request._id || request.id;
      console.log('📡 Using PUT for request ID:', requestId);
      
      // Use PUT which we know works
      await axios.put(`${API_CONFIG.getRequestUrl()}/${requestId}`, updateData);
      console.log('✅ PUT request successful');

      // Update equipment availability if equipment exists
      const equipmentId = request.equipmentId || request.equipment?._id || request.equipment?.id;
      if (equipmentId) {
        console.log('🔧 Updating equipment availability:', equipmentId);
        
        const equipmentUpdateData = {
          available: newStatus === "approved" ? false : true
        };

        try {
          // Use PUT for equipment update as well (or PATCH if that works)
          await axios.put(
            `${API_CONFIG.getEquipmentUrl()}/${equipmentId}`,
            equipmentUpdateData
          );
          console.log('✅ Equipment availability updated');
        } catch (equipError) {
          console.warn('⚠️ Could not update equipment availability:', equipError.message);
          // Try PATCH if PUT fails for equipment
          try {
            await axios.patch(
              `${API_CONFIG.getEquipmentUrl()}/${equipmentId}`,
              equipmentUpdateData
            );
            console.log('✅ Equipment availability updated with PATCH');
          } catch (patchError) {
            console.warn('⚠️ Both PUT and PATCH failed for equipment:', patchError.message);
          }
        }
      }

      // Update local state immediately for better UX
      setRequests(prev =>
        prev.map(req =>
          (req._id === id || req.id === id) 
            ? { ...req, ...updateData } 
            : req
        )
      );

      // Show success message
      if (newStatus === "approved") {
        alert("✅ Request approved successfully! Equipment is now unavailable for other customers.");
      } else if (newStatus === "rejected") {
        alert("❌ Request rejected successfully! Equipment is now available for other customers.");
      }

      // Refresh data to ensure consistency
      setTimeout(() => {
        fetchData();
      }, 1000);

    } catch (err) {
      console.error('❌ Update error:', err);
      
      let errorMessage = "Failed to update request status. ";
      
      if (err.response?.status === 404) {
        errorMessage += "The update endpoint was not found (404).";
      } else if (err.response?.status === 400) {
        errorMessage += "Bad request. Check the data format.";
      } else if (err.response?.data?.message) {
        errorMessage += err.response.data.message;
      } else {
        errorMessage += err.message;
      }
      
      alert(errorMessage);
    }
  };

  const refreshData = () => {
    fetchData();
  };

  return (
    <div className="provider-home-page">
      <ProviderHero title="My Rental Requests" />

      <main className="provider-content">
        <div className="request-header">
          <div className="location-badge">
            <p>Manage Requests:</p>
            <FaClipboardList />
            {requests.length} Requests
            <button 
              onClick={refreshData} 
              className="refresh-btn"
              disabled={refreshing}
            >
              <FiRefreshCw className={refreshing ? 'spinning' : ''} />
              {refreshing ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>
        </div>

        {/* Debug Info - Remove in production */}
        <div className="debug-info" style={{
          padding: '10px', 
          background: '#f8f9fa', 
          border: '1px solid #e9ecef',
          borderRadius: '5px', 
          marginBottom: '20px', 
          fontSize: '12px',
          color: '#6c757d'
        }}>
          <strong>Debug Info:</strong> Provider ID: {providerId} | Total Requests: {requests.length} | 
          User Map Keys: {Object.keys(userMap).length} | Equipment Map Keys: {Object.keys(equipmentMap).length}
        </div>

        {/* Requests Container */}
        <div className="catalog-container">
          <div className="catalog-header">
            <h2 className="catalog-title">Rental Requests</h2>
            {isLoading ? (
              <p className="no-equipment">Loading requests...</p>
            ) : requests.length === 0 ? (
              <div className="no-equipment">
                <p>No rental requests found for your equipment.</p>
                <p style={{fontSize: '0.9rem', color: '#6c757d'}}>
                  Provider ID: {providerId}
                </p>
              </div>
            ) : null}
          </div>

          {!isLoading && requests.length > 0 && (
            <div className="catalog-body">
              <div className="equipment-grid">
                {requests.map((req, index) => {
                  const customerId = String(req.customerId || req.customer?._id || req.customer?.id);
                  const user = userMap[customerId];
                  const equipmentId = req.equipmentId || req.equipment?._id || req.equipment?.id;
                  const equipment = equipmentId ? equipmentMap[equipmentId] : null;

                  return (
                    <div key={req._id || req.id || index} className="equipment-card">
                      <h3 className="equipment-name">{req.equipmentName}</h3>
                      
                      {equipment && (
                        <p className="equipment-detail">
                          <strong>Equipment Status:</strong>{" "}
                          <span className={`status-badge ${equipment.available ? 'available' : 'unavailable'}`}>
                            {equipment.available ? 'Available' : 'Unavailable'}
                          </span>
                        </p>
                      )}
                      
                      <p className="equipment-detail">
                        <strong>Customer Name:</strong> {req.customerName || user?.name || 'Unknown'}
                      </p>
                      
                      <p className="equipment-detail">
                        <strong>Mobile:</strong> {user?.mobile || req.customerMobile || 'Unknown'}
                      </p>
                      
                      {equipmentId && (
                        <p className="equipment-detail">
                          <strong>Equipment ID:</strong> {equipmentId}
                        </p>
                      )}
                      
                      <p className="equipment-detail">
                        <strong>Requested At:</strong> {new Date(req.createdAt || req.requestedAt || req.date).toLocaleString()}
                      </p>
                      
                      <p className="equipment-detail">
                        <strong>Request Status:</strong>{" "}
                        <span className={`status-badge ${(req.status || 'pending').toLowerCase()}`}>
                          {req.status || 'pending'}
                        </span>
                      </p>

                      {(req.status === "pending" || !req.status) && (
                        <div className="action-buttons" style={{ marginTop: '1rem', gap: '0.5rem' }}>
                          <button
                            className="action-button primary"
                            onClick={() => updateStatus(req._id || req.id, "approved")}
                            style={{ minWidth: 'auto', padding: '0.5rem 1rem' }}
                          >
                            <FiCheckCircle /> Approve
                          </button>
                          <button
                            className="action-button info"
                            onClick={() => updateStatus(req._id || req.id, "rejected")}
                            style={{ minWidth: 'auto', padding: '0.5rem 1rem' }}
                          >
                            <FiX /> Reject
                          </button>
                        </div>
                      )}

                      {req.responseMessage && (
                        <p className="equipment-detail">
                          <strong>Response:</strong> {req.responseMessage}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Floating Home Button */}
        <button
          className="provider-home-fab"
          aria-label="Go to Provider Home"
          title="Provider Home"
          onClick={() => navigate('/provider-home')}
        >
          <FiHome />
        </button>
      </main>
    </div>
  );
}
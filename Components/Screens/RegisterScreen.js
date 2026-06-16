import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  ImageBackground,
  Animated,
  Dimensions,
  Modal,
  Alert,
  ScrollView,
  FlatList,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BASE_URL } from '@env';

const rawApiUrl = BASE_URL;
const API_URL = rawApiUrl.startsWith('http')
  ? rawApiUrl
  : `http://${rawApiUrl}`;
import { launchImageLibrary } from 'react-native-image-picker';
import { Image } from 'react-native';
import { Linking } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';

const { width } = Dimensions.get('window');

export default function RegisterScreen({ navigation }) {
  const [step, setStep] = useState(1);
  const [paymentImage, setPaymentImage] = useState(null);
  const slideAnim = useRef(new Animated.Value(0)).current;

  const [form, setForm] = useState({
    name: '',
    email: '',
    mobile: '',
    otp: '',
    companyName: '',
    city: '',
    chapterId: '',
    password: '',
    confirmPassword: '',
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [cities, setCities] = useState([]);
  const [chapters, setChapters] = useState([]);
  const [loading, setLoading] = useState(false);
  const [chaptersLoading, setChaptersLoading] = useState(true);
  const [chaptersError, setChaptersError] = useState('');
  const [logo, setLogo] = useState(null);

  const [otpModal, setOtpModal] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [otpLoading, setOtpLoading] = useState(false);
  const [otpError, setOtpError] = useState('');
  const [otpSuccessMessage, setOtpSuccessMessage] = useState('');
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [verifyError, setVerifyError] = useState('');
  const [chapterDropdownVisible, setChapterDropdownVisible] = useState(false);

  const [registerLoading, setRegisterLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [userStatus, setUserStatus] = useState(null);
  const [selectedCity, setSelectedCity] = useState('');
  const [filteredChapters, setFilteredChapters] = useState([]);
  const [cityDropdownVisible, setCityDropdownVisible] = useState(false);
  const [showPayment, setShowPayment] = useState(false);
  const [showApps, setShowApps] = useState(false);
  const [showUpload, setShowUpload] = useState(false);

  const LOCAL_CHAPTERS = [
    { _id: '1', name: 'Mumbai Chapter', city: 'Mumbai' },
    { _id: '2', name: 'Bangalore Chapter', city: 'Bangalore' },
    { _id: '3', name: 'Delhi Chapter', city: 'Delhi' },
    { _id: '4', name: 'Pune Chapter', city: 'Pune' },
    { _id: '5', name: 'Hyderabad Chapter', city: 'Hyderabad' },
  ];

  const saveTokens = async (accessToken, refreshToken) => {
    if (accessToken) {
      await AsyncStorage.setItem('accessToken', accessToken);
    }
    if (refreshToken) {
      await AsyncStorage.setItem('refreshToken', refreshToken);
    }
  };

  const getAuthHeaders = async () => {
    const accessToken = await AsyncStorage.getItem('accessToken');
    const headers = {};
    if (accessToken) {
      headers.Authorization = `Bearer ${accessToken}`;
    }
    return headers;
  };

  const refreshAccessToken = async () => {
    try {
      const refreshToken = await AsyncStorage.getItem('refreshToken');
      if (!refreshToken) {
        console.log('No refresh token available');
        return false;
      }

      const response = await fetch(`${API_URL}auth/refresh-token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refreshToken }),
      });

      const data = await response.json();
      if (response.ok && data.success && data.data?.accessToken) {
        await saveTokens(data.data.accessToken, data.data.refreshToken);
        console.log('✅ Access token refreshed successfully');
        return true;
      }

      console.log('Unable to refresh token:', data.message || response.status);
      return false;
    } catch (error) {
      console.log('Refresh token error:', error.message);
      return false;
    }
  };

  useEffect(() => {
    fetchCities();
    fetchChapters();
  }, []);

  useEffect(() => {
    console.log('otpModal state changed:', otpModal);
  }, [otpModal]);

  useEffect(() => {
    console.log('Chapters state updated:', chapters);
    console.log('Chapters count:', chapters.length);
  }, [chapters]);

  const initializeApp = async () => {
    try {
      console.log('Initializing app and fetching chapters...');
      await fetchChapters();
      console.log('Chapters initialized');
    } catch (error) {
      console.log('Error initializing chapters:', error);
      setChaptersLoading(false);
      setChaptersError('Unable to load chapter list');
      setChapters(LOCAL_CHAPTERS);
    }
  };

  const fetchChapters = async () => {
    try {
      setChaptersLoading(true);
      setChaptersError('');

      console.log('Fetching chapters from:', `${API_URL}admin/chapters`);

      const response = await fetch(`${API_URL}admin/chapters`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      console.log('Chapters response status:', response.status);

      const data = await response.json();

      console.log('Chapters data:', data);

      if (data.success && data.data && data.data.length > 0) {
        console.log('Chapters loaded successfully:', data.data);
        setChapters(data.data);
        setChaptersError('');
      } else {
        console.log('Error fetching chapters or empty response:', data.message);
        setChaptersError('Unable to load chapter list');
        setChapters(LOCAL_CHAPTERS);
      }
    } catch (error) {
      console.log('Error fetching chapters:', error.message);
      console.log('Error details:', error);
      setChaptersError('Unable to load chapter list. Using local chapters.');
      setChapters(LOCAL_CHAPTERS);
    } finally {
      setChaptersLoading(false);
    }
  };

  const handleRegistration = async () => {
    setLoading(true);

    try {
      const formData = new FormData();

      formData.append('name', form.name);
      formData.append('email', form.email);
      formData.append('mobile', form.mobile);
      formData.append('password', form.password);
      formData.append('companyName', form.companyName);
      formData.append('city', form.city);

      formData.append('chapterId', form.chapterId);

      if (logo) {
        const logoUri = logo.uri;
        const logoName = logo.fileName || `logo_${Date.now()}.jpg`;
        const logoType = logo.type || 'image/jpeg';

        formData.append('companyLogo', {
          uri: logoUri,
          name: logoName,
          type: logoType,
        });
      }

      if (paymentImage) {
        const paymentUri = paymentImage.uri;
        const paymentName =
          paymentImage.fileName || `payment_${Date.now()}.jpg`;
        const paymentType = paymentImage.type || 'image/jpeg';

        formData.append('paymentProof', {
          uri: paymentUri,
          name: paymentName,
          type: paymentType,
        });
      }

      console.log('Submitting registration with data:', {
        name: form.name,
        email: form.email,
        mobile: form.mobile,
        companyName: form.companyName,
        chapterId: form.chapterId,
        hasLogo: !!logo,
        hasPayment: !!paymentImage,
      });

      const response = await fetch(`${API_URL}auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        body: formData,
      });

      const data = await response.json();
      console.log('Registration response:', response.status, data);

      if (data.success) {
        console.log('REGISTER RESPONSE:', data);

        const userId =
          data.data?.userId ||
          data.data?._id ||
          data.data?.id ||
          data?._id ||
          data?.id ||
          data?.user?._id ||
          data?.user?.id;
        const userStatus = data.data?.status || data?.data?.status || 'pending';
        console.log('User ID:', userId);

        if (userId) {
          await AsyncStorage.setItem('userId', userId);
          console.log('Saved UserId:', userId);
        } else {
          console.log('❌ UserId not found in response');
        }

        const emailToSave =
          form.email ||
          data.data?.email ||
          data?.data?.email ||
          data?.user?.email;
        if (emailToSave) {
          await AsyncStorage.setItem('userEmail', emailToSave);
        }

        await AsyncStorage.setItem('userStatus', userStatus);

        Alert.alert('Success', data.message || 'Registration successful!');
        navigation.navigate('Login');
      } else if (data.message === 'Email already registered') {
        console.log('User already exists, fetching status...');

        try {
          const statusResponse = await fetch(`${API_URL}auth/check-status`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: form.email }),
          });

          const statusData = await statusResponse.json();
          console.log('Status API response:', statusData);

          if (statusData.success) {
            const userId =
              statusData.data?.userId ||
              statusData.data?._id ||
              statusData.data?.id ||
              statusData?._id ||
              statusData?.id ||
              statusData?.user?._id ||
              statusData?.user?.id;
            const userStatus =
              statusData.data?.status || statusData?.data?.status || 'pending';

            if (userId) {
              await AsyncStorage.setItem('userId', userId);
              console.log('Saved existing UserId:', userId);
            }

            if (form.email) {
              await AsyncStorage.setItem('userEmail', form.email);
            }

            await AsyncStorage.setItem('userStatus', userStatus);

            navigation.navigate('Status');
          } else {
            Alert.alert(
              'Error',
              statusData.message || 'Failed to fetch status',
            );
          }
        } catch (error) {
          console.log('Status fetch error:', error);
          Alert.alert('Error', 'Unable to fetch user status');
        }
      } else {
        Alert.alert(
          'Registration Failed',
          data.message || 'Something went wrong',
        );
      }
    } catch (error) {
      console.error('Registration error:', error);
      Alert.alert('Error', 'Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };
  const isStep1Valid = () => {
    // 🔄 TEMPORARY BYPASS - Allow Next without email verification
    return (
      form.name.trim() && form.email.trim() && form.mobile.trim() // Removed: && otpVerified
    );
  };

  const isStep2Valid = () => {
    return form.companyName.trim() && form.chapterId.trim();
  };

  const isStep3Valid = () => {
    return true;
  };

  const isStep4Valid = () => {
    return (
      form.password.trim() &&
      form.confirmPassword.trim() &&
      form.password === form.confirmPassword
    );
  };

  const handleChange = (key, value) => {
    if (key === 'email' && otpVerified) {
      setOtpVerified(false);
      setOtpError('');
      setOtpModal(false);
      console.log('✅ Email changed after verification, OTP status reset');
    }
    setForm({ ...form, [key]: value });
  };

  const sendOtp = async () => {
    console.log('🔹 sendOtp() called');
    if (!form.email.trim()) {
      console.warn('❌ Email is empty, cannot send OTP');
      Alert.alert('Error', 'Please enter your email address first.');
      return;
    }
    console.log('✅ Email validated:', form.email);
    setOtpLoading(true);
    setOtpError('');
    setOtpSuccessMessage('');
    try {
      console.log('📧 Sending OTP to:', form.email);
      console.log('🔗 API URL:', `${API_URL}auth/send-otp`);
      console.log('📝 Request payload:', { email: form.email });

      const response = await fetch(`${API_URL}auth/send-otp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email: form.email }),
      });

      console.log('📨 Response received - Status:', response.status);

      const data = await response.json();
      console.log('✅ Response data parsed:', data);
      console.log('OTP send response', response.status, data);

      if (!response.ok) {
        console.warn('❌ OTP send failed with status', response.status);
        console.warn('❌ Error message from server:', data);
        setOtpError(data.message || `Server error ${response.status}`);
        return;
      }

      if (data.success) {
        console.log('✅ OTP sent successfully');
        console.log('Setting OTP modal to true');
        setOtpSuccessMessage(data.message || 'OTP sent successfully');
        setOtpModal(true);
        console.log('✅ OTP modal state opened');

        setTimeout(() => {
          console.log(
            '⏱️ Modal should be visible now, otpModal state:',
            otpModal,
          );
        }, 100);
      } else {
        console.warn('⚠️ OTP send unsuccessful - success flag is false');
        console.warn('⚠️ Error from server:', data.message);
        setOtpError(data.message || 'Failed to send OTP');
      }
    } catch (error) {
      console.error('❌ OTP send exception:', error.message);
      console.error('❌ Full error object:', error);
      setOtpError('Network error. Please try again.');
    } finally {
      console.log('🔹 sendOtp() finally block - setting otpLoading to false');
      setOtpLoading(false);
    }
  };
  console.log('Form State:', form);
  const verifyOtp = async () => {
    if (!form.otp.trim()) {
      Alert.alert('Error', 'Please enter the OTP.');
      return;
    }
    setVerifyLoading(true);
    setVerifyError('');
    try {
      const response = await fetch(`${API_URL}auth/verify-otp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email: form.email, otp: form.otp }),
      });
      const data = await response.json();
      if (data.success) {
        if (data.token || data.accessToken) {
          const token = data.token || data.accessToken;
          await AsyncStorage.setItem('accessToken', token);
          console.log('✅ Token saved to AsyncStorage');
        }

        if (data.userId || data.data?._id || data.data?.id) {
          const userId = data.userId || data.data?._id || data.data?.id;
          await AsyncStorage.setItem('userId', userId);
          console.log('✅ UserId saved to AsyncStorage');
        }

        Alert.alert('Success', data.message);
        setOtpVerified(true);
        setOtpModal(false);
        setForm({ ...form, otp: '' });

        setChaptersLoading(true);
        setTimeout(() => fetchChapters(), 500);
      } else {
        setVerifyError(data.message || 'Failed to verify OTP');
      }
    } catch (error) {
      setVerifyError('Network error. Please try again.');
    } finally {
      setVerifyLoading(false);
    }
  };

  const pickImage = async () => {
    try {
      const result = await launchImageLibrary({
        mediaType: 'photo',
        quality: 0.7,
      });

      if (result.didCancel) {
        return;
      }

      if (result.errorCode) {
        Alert.alert('Error', result.errorMessage || 'Image selection failed.');
        return;
      }

      if (result.assets && result.assets.length > 0) {
        setLogo(result.assets[0]);
      }
    } catch (error) {
      Alert.alert('Error', 'Unable to open image library. Please try again.');
    }
  };

  const nextStep = () => {
    if (step === 1 && !isStep1Valid()) {
      Alert.alert(
        'Error',
        'Please verify your email with OTP before continuing.',
      );
      return;
    }
    if (step === 2 && !isStep2Valid()) {
      Alert.alert(
        'Error',
        'Please fill in your company details and select a chapter.',
      );
      return;
    }

    Animated.timing(slideAnim, {
      toValue: -width,
      duration: 300,
      useNativeDriver: true,
    }).start(() => {
      setStep(step + 1);
      slideAnim.setValue(width);
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start();
    });
  };

  const prevStep = () => {
    Animated.timing(slideAnim, {
      toValue: width,
      duration: 300,
      useNativeDriver: true,
    }).start(() => {
      setStep(step - 1);
      slideAnim.setValue(-width);
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start();
    });
  };

  const openUPI = async () => {
    const upiUrl =
      'upi://pay?pa=MAB.037327062150003@AXISBANK&pn=GBN Social Association&am=1132&cu=INR&tn=GBN Membership Fee';

    try {
      const supported = await Linking.canOpenURL(upiUrl);

      if (supported) {
        await Linking.openURL(upiUrl);
      } else {
        Alert.alert(
          'UPI Not Found',
          'Please install Google Pay, PhonePe, Paytm or BHIM',
        );
      }
    } catch (error) {
      console.log(error);
      Alert.alert('Error', 'Unable to open UPI app');
    }
  };

  // Upload Screenshot
  const pickPaymentImage = async () => {
    const result = await launchImageLibrary({
      mediaType: 'photo',
    });

    if (result.assets && result.assets.length > 0) {
      setPaymentImage(result.assets[0]);
    }
  };
  const handleCitySelect = async city => {
    try {
      console.log('Selected City:', city);

      setSelectedCity(city);

      setForm(prev => ({
        ...prev,
        city: city,
        chapterId: '',
      }));

      setCityDropdownVisible(false);

      setFilteredChapters([]);

      const response = await fetch(
        `${API_URL}chapters/chapters-by-city/${city}`,
      );

      const data = await response.json();

      console.log('Chapters API Response:', data);

      if (data.success) {
        setFilteredChapters(data.data);
      } else {
        setFilteredChapters([]);
      }
    } catch (error) {
      console.log('Chapter Fetch Error:', error);

      setFilteredChapters([]);
    }
  };
  const fetchCities = async () => {
    try {
      const response = await fetch(`${API_URL}chapters/cities`);

      const data = await response.json();

      if (data.success) {
        setCities(data.data);
      }
    } catch (error) {
      console.log('Cities error:', error);
    }
  };

  return (
    <ImageBackground
      source={require('../Images/bgimage2.png')}
      style={styles.container}
      imageStyle={styles.backgroundImage}
    >
      <StatusBar
        translucent
        backgroundColor="transparent"
        barStyle="light-content"
      />

      <Text style={styles.header}>Create Account</Text>

      <Animated.View
        style={[styles.card, { transform: [{ translateX: slideAnim }] }]}
      >
        {step === 1 && (
          <>
            <Text style={styles.title}>👤 Personal Details</Text>

            <TextInput
              placeholder="Full Name"
              placeholderTextColor="#000"
              style={styles.input}
              value={form.name}
              onChangeText={v => handleChange('name', v)}
            />

            <TextInput
              placeholder="Email Address"
              placeholderTextColor="#000"
              style={styles.input}
              value={form.email}
              onChangeText={v => handleChange('email', v)}
            />

            {!otpVerified && (
              <TouchableOpacity
                style={[styles.button, otpLoading && styles.disabledButton]}
                onPress={sendOtp}
                disabled={otpLoading}
              >
                <Text style={styles.buttonText}>
                  {otpLoading ? 'Sending OTP...' : 'Verify Email'}
                </Text>
              </TouchableOpacity>
            )}

            {otpError ? <Text style={styles.error}>{otpError}</Text> : null}

            {otpVerified && (
              <Text style={styles.success}>✔ Email Verified</Text>
            )}

            <TextInput
              placeholder="Mobile Number"
              placeholderTextColor="#000000"
              style={styles.input}
              keyboardType="numeric"
              value={form.mobile}
              onChangeText={v => handleChange('mobile', v)}
            />

            <TouchableOpacity
              style={[styles.button, !isStep1Valid() && styles.disabledButton]}
              disabled={!isStep1Valid()}
              onPress={nextStep}
            >
              <Text style={styles.buttonText}>Next →</Text>
            </TouchableOpacity>
          </>
        )}

        {step === 2 && (
          <ScrollView showsVerticalScrollIndicator={false}>
            <Text style={styles.title}>🏢 Business Details</Text>

            <TextInput
              placeholder="Company Name"
              placeholderTextColor="#000000"
              style={styles.input}
              value={form.companyName}
              onChangeText={v => handleChange('companyName', v)}
            />

            <TouchableOpacity style={styles.upload} onPress={pickImage}>
              <Text>
                {logo ? '✔ Logo Selected' : 'Upload Company Logo (optional)'}
              </Text>
            </TouchableOpacity>

            {logo?.uri ? (
              <Image
                source={{ uri: logo.uri }}
                style={styles.logoPreview}
                resizeMode="contain"
              />
            ) : null}

            {/* CITY DROPDOWN */}

            <TouchableOpacity
              style={styles.dropdownButton}
              onPress={() => setCityDropdownVisible(true)}
            >
              <Text style={styles.dropdownButtonText}>
                {selectedCity || 'Select City'}
              </Text>
            </TouchableOpacity>

            {cityDropdownVisible && (
              <View style={styles.dropdownPanel}>
                <Text style={styles.dropdownTitle}>Select City</Text>

                <ScrollView style={styles.dropdownScroll}>
                  {cities.map((city, index) => (
                    <TouchableOpacity
                      key={index}
                      style={styles.dropdownItem}
                      onPress={() => handleCitySelect(city)}
                    >
                      <Text style={styles.dropdownItemText}>{city}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>

                <TouchableOpacity
                  style={styles.dropdownClose}
                  onPress={() => setCityDropdownVisible(false)}
                >
                  <Text style={styles.buttonText}>Close</Text>
                </TouchableOpacity>
              </View>
            )}

            {chaptersLoading ? (
              <Text style={styles.loading}>Loading chapters...</Text>
            ) : chaptersError ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>⚠️ {chaptersError}</Text>
                <TouchableOpacity
                  style={styles.retryButton}
                  onPress={fetchChapters}
                >
                  <Text style={styles.buttonText}>Retry</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <>
                <TouchableOpacity
                  style={styles.dropdownButton}
                  onPress={() => {
                    if (!selectedCity) {
                      Alert.alert('Select City', 'Please select city first');
                      return;
                    }

                    setChapterDropdownVisible(true);
                  }}
                >
                  <Text style={styles.dropdownButtonText}>
                    {!selectedCity
                      ? 'Select City First'
                      : form.chapterId
                      ? filteredChapters.find(ch => ch._id === form.chapterId)
                          ?.name || 'Select Chapter'
                      : 'Select Chapter'}
                  </Text>
                </TouchableOpacity>

                {chapterDropdownVisible && (
                  <View style={styles.dropdownPanel}>
                    <Text style={styles.dropdownTitle}>Select a Chapter</Text>
                    <ScrollView style={styles.dropdownScroll}>
                      {filteredChapters && filteredChapters.length > 0 ? (
                        filteredChapters.map(ch => (
                          <TouchableOpacity
                            key={ch._id}
                            style={[
                              styles.dropdownItem,
                              form.chapterId === ch._id &&
                                styles.dropdownItemSelected,
                            ]}
                            onPress={() => {
                              handleChange('chapterId', ch._id);
                              setChapterDropdownVisible(false);
                            }}
                          >
                            <Text
                              style={[
                                styles.dropdownItemText,
                                form.chapterId === ch._id &&
                                  styles.dropdownItemTextSelected,
                              ]}
                            >
                              {ch.name} - {ch.city}
                            </Text>
                          </TouchableOpacity>
                        ))
                      ) : (
                        <Text style={styles.noChapers}>
                          No chapters available
                        </Text>
                      )}
                    </ScrollView>
                    <TouchableOpacity
                      style={styles.dropdownClose}
                      onPress={() => setChapterDropdownVisible(false)}
                    >
                      <Text style={styles.buttonText}>Close</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </>
            )}

            <View style={styles.row}>
              <TouchableOpacity style={styles.back} onPress={prevStep}>
                <Text style={styles.backText}>Back</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.button,
                  !isStep2Valid() && styles.disabledButton,
                ]}
                disabled={!isStep2Valid()}
                onPress={nextStep}
              >
                <Text style={styles.buttonText}>Next</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        )}

        {/* STEP 3 */}
        {step === 4 && (
          <ScrollView showsVerticalScrollIndicator={false}>
            <Text style={styles.title}>💳 Complete Payment</Text>

            {/* � PAYMENT CARD */}
            <TouchableOpacity
              style={styles.paymentAccordion}
              onPress={() => setShowPayment(!showPayment)}
            >
              <View>
                <Text style={styles.paymentAccordionTitle}>
                  💳 Membership Payment
                </Text>

                <Text style={styles.paymentAccordionSub}>
                  UPI • QR • PhonePe • GPay
                </Text>
              </View>

              <Icon
                name={showPayment ? 'chevron-up' : 'chevron-down'}
                size={24}
                color="#0B3D2E"
              />
            </TouchableOpacity>

            {showPayment && (
              <View style={styles.paymentContainer}>
                <View style={styles.paymentHero}>
                  <Text style={styles.paymentHeroTitle}>
                    Membership Payment
                  </Text>

                  <Text style={styles.paymentHeroSub}>Secure UPI Payment</Text>
                </View>

                <View style={styles.qrCard}>
                  <Image
                    source={require('../Images/gbnscanner.jpg')}
                    style={styles.qrImage}
                    resizeMode="contain"
                  />

                  <Text style={styles.amountTitle}>Membership Fee</Text>

                  <Text style={styles.amountValue}>₹959 + 18% GST</Text>

                  <Text style={styles.totalAmount}>Total Payable: ₹1132</Text>

                  <Text style={styles.scanTitle}>Scan QR Code To Pay</Text>
                </View>

                <View style={styles.upiCard}>
                  <Text style={styles.upiLabel}>UPI ID</Text>

                  <Text selectable style={styles.upiText}>
                    MAB.037327062150003@AXISBANK
                  </Text>

                  <TouchableOpacity
                    style={styles.copyButton}
                    onPress={() => {
                      Alert.alert('UPI ID', 'MAB.037327062150003@AXISBANK');
                    }}
                  >
                    <Text style={styles.copyText}>Copy UPI ID</Text>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  style={styles.paymentAccordion}
                  onPress={() => setShowApps(!showApps)}
                >
                  <Text style={styles.paymentAccordionTitle}>
                    Choose Payment App
                  </Text>

                  <Icon
                    name={showApps ? 'chevron-up' : 'chevron-down'}
                    size={22}
                    color="#0B3D2E"
                  />
                </TouchableOpacity>

                {showApps && (
                  <View style={styles.appsContainer}>
                    <TouchableOpacity style={styles.appItem} onPress={openUPI}>
                      <Text style={styles.appText}>🟢 Google Pay</Text>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.appItem} onPress={openUPI}>
                      <Text style={styles.appText}>🟣 PhonePe</Text>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.appItem} onPress={openUPI}>
                      <Text style={styles.appText}>🔵 Paytm</Text>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.appItem} onPress={openUPI}>
                      <Text style={styles.appText}>🟠 BHIM UPI</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            )}

            {/* 🔥 Upload Screenshot */}
            <TouchableOpacity
              style={styles.paymentAccordion}
              onPress={() => setShowUpload(!showUpload)}
            >
              <Text style={styles.paymentAccordionTitle}>
                Upload Payment Proof
              </Text>

              <Icon
                name={showUpload ? 'chevron-up' : 'chevron-down'}
                size={22}
                color="#0B3D2E"
              />
            </TouchableOpacity>

            {showUpload && (
              <>
                <TouchableOpacity
                  style={styles.upload}
                  onPress={pickPaymentImage}
                >
                  <Text>
                    {paymentImage
                      ? '✔ Screenshot Selected'
                      : 'Upload Screenshot (optional)'}
                  </Text>
                </TouchableOpacity>

                {paymentImage?.uri && (
                  <Image
                    source={{ uri: paymentImage.uri }}
                    style={styles.paymentPreview}
                  />
                )}
              </>
            )}

            {/* BUTTONS */}
            <View style={styles.row}>
              <TouchableOpacity style={styles.back} onPress={prevStep}>
                <Text style={styles.backText}>Back</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.button}
                onPress={handleRegistration}
              >
                <Text style={styles.buttonText}>Register</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        )}

        {/* STEP 4 */}
        {step === 3 && (
          <>
            <Text style={styles.title}>🔐 Account Setup</Text>

            <View style={styles.inputWithIcon}>
              <TextInput
                placeholder="Password"
                placeholderTextColor="#000"
                secureTextEntry={!showPassword}
                style={styles.inputWithIconInput}
                value={form.password}
                onChangeText={v => handleChange('password', v)}
                autoCapitalize="none"
              />
              <TouchableOpacity
                style={styles.eyeButton}
                onPress={() => setShowPassword(prev => !prev)}
              >
                <Icon
                  name={showPassword ? 'eye-off' : 'eye'}
                  size={20}
                  color="#000"
                />
              </TouchableOpacity>
            </View>

            <View style={styles.inputWithIcon}>
              <TextInput
                placeholder="Confirm Password"
                placeholderTextColor="#000"
                secureTextEntry={!showConfirmPassword}
                style={styles.inputWithIconInput}
                value={form.confirmPassword}
                onChangeText={v => handleChange('confirmPassword', v)}
                autoCapitalize="none"
              />
              <TouchableOpacity
                style={styles.eyeButton}
                onPress={() => setShowConfirmPassword(prev => !prev)}
              >
                <Icon
                  name={showConfirmPassword ? 'eye-off' : 'eye'}
                  size={20}
                  color="#000"
                />
              </TouchableOpacity>
            </View>

            {form.password &&
              form.confirmPassword &&
              form.password !== form.confirmPassword && (
                <Text style={styles.error}>❌ Passwords don't match</Text>
              )}
            {isStep4Valid() && (
              <Text style={styles.success}>✅ Passwords match</Text>
            )}

            <View style={styles.row}>
              <TouchableOpacity style={styles.back} onPress={prevStep}>
                <Text style={styles.backText}>Back</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.button,
                  !isStep4Valid() && styles.disabledButton,
                ]}
                disabled={!isStep4Valid()}
                onPress={nextStep}
              >
                <Text style={styles.buttonText}>Next</Text>
              </TouchableOpacity>
            </View>
          </>
        )}
      </Animated.View>

      {/* OTP MODAL */}
      <Modal
        visible={otpModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setOtpModal(false)}
      >
        <View style={styles.modal}>
          <View style={styles.modalBox}>
            <TouchableOpacity
              style={{ alignSelf: 'flex-end', marginBottom: 10 }}
              onPress={() => setOtpModal(false)}
            >
              <Text style={{ fontSize: 24, color: '#666' }}>×</Text>
            </TouchableOpacity>

            <Text style={{ fontSize: 18, fontWeight: 'bold' }}>Enter OTP</Text>

            {otpSuccessMessage ? (
              <Text style={styles.success}>{otpSuccessMessage}</Text>
            ) : null}

            <TextInput
              style={styles.input}
              placeholderTextColor="#000"
              value={form.otp}
              onChangeText={v => handleChange('otp', v)}
              keyboardType="numeric"
              placeholder="Enter OTP"
            />

            <TouchableOpacity style={styles.button} onPress={verifyOtp}>
              <Text style={styles.buttonText}>Verify</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
    backgroundColor: '#e8f4ef',
  },

  backgroundImage: {
    opacity: 0.16,
  },

  header: {
    color: '#000',
    fontSize: 26,
    textAlign: 'center',
    marginBottom: 24,
    fontWeight: '800',
    letterSpacing: 0.3,
  },

  card: {
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 28,
    padding: 24,
    shadowColor: '#0B3D2E',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.12,
    shadowRadius: 24,
    elevation: 10,
    borderWidth: 1,
    borderColor: 'rgba(11,61,46,0.08)',
  },

  title: {
    fontWeight: '800',
    fontSize: 20,
    marginBottom: 14,
    color: '#0B3D2E',
  },

  input: {
    borderWidth: 1,
    borderColor: '#cde2d7',
    backgroundColor: '#f6fbf8',
    padding: 14,
    borderRadius: 14,
    marginTop: 12,
    color: '#122620',
  },

  button: {
    backgroundColor: '#0B3D2E',
    padding: 16,
    borderRadius: 14,
    marginTop: 20,
    alignItems: 'center',
    shadowColor: '#0B3D2E',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.18,
    shadowRadius: 18,
    elevation: 6,
  },

  disabledButton: {
    backgroundColor: '#b8c7be',
    opacity: 0.7,
  },

  back: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#0B3D2E',
    padding: 14,
    borderRadius: 14,
    marginTop: 20,
    marginRight: 10,
    alignItems: 'center',
  },

  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },

  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 15,
    letterSpacing: 0.2,
  },

  backText: {
    color: '#0B3D2E',
    fontWeight: 'bold',
    fontSize: 15,
  },

  upload: {
    borderWidth: 1,
    borderColor: '#cde2d7',
    backgroundColor: '#fbfdfb',
    padding: 15,
    borderRadius: 14,
    marginTop: 12,
    alignItems: 'center',
  },

  success: {
    color: 'green',
    marginTop: 10,
  },

  error: {
    color: 'red',
    marginTop: 5,
    fontSize: 12,
  },

  modal: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  modalBox: {
    backgroundColor: '#fff',
    padding: 24,
    borderRadius: 20,
    width: '85%',
    borderWidth: 2,
    borderColor: '#0B3D2E',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 12,
  },
  chapterContainer: {
    marginTop: 10,
  },
  chapterLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#0B3D2E',
  },
  chapterOption: {
    borderWidth: 1,
    borderColor: '#ddd',
    padding: 12,
    borderRadius: 10,
    marginBottom: 8,
  },
  selectedChapter: {
    borderColor: '#0B3D2E',
    backgroundColor: '#f0f8f0',
  },
  chapterText: {
    fontSize: 14,
  },
  loading: {
    textAlign: 'center',
    color: '#666',
    marginTop: 10,
  },
  confirmationText: {
    textAlign: 'center',
    color: '#666',
    fontSize: 16,
    marginTop: 20,
    marginBottom: 20,
  },

  logoPreview: {
    width: '100%',
    height: 120,
    marginTop: 12,
    borderRadius: 10,
  },
  dropdownButton: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    marginTop: 10,
    backgroundColor: '#fff',
    padding: 14,
  },
  dropdownButtonText: {
    fontSize: 16,
    color: '#333',
  },
  dropdownOverlay: {
    flex: 1,
    backgroundColor: '#00000080',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  dropdownContent: {
    backgroundColor: '#fff',
    borderRadius: 12,
    maxHeight: '70%',
    width: '100%',
    paddingBottom: 10,
  },
  dropdownPanel: {
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#d6e8de',
    marginTop: 10,
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 8,
  },
  dropdownScroll: {
    maxHeight: 280,
    marginTop: 8,
  },
  dropdownTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    paddingBottom: 10,
    color: '#0B3D2E',
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
  },
  dropdownItem: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  dropdownItemSelected: {
    backgroundColor: '#f0f8f0',
    borderLeftWidth: 4,
    borderLeftColor: '#0B3D2E',
  },
  dropdownItemText: {
    fontSize: 15,
    color: '#333',
  },
  dropdownItemTextSelected: {
    color: '#0B3D2E',
    fontWeight: 'bold',
  },
  dropdownClose: {
    backgroundColor: '#0B3D2E',
    padding: 12,
    borderRadius: 10,
    margin: 10,
    alignItems: 'center',
  },
  inputWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    marginTop: 10,
    paddingHorizontal: 12,
    backgroundColor: '#fff',
  },
  inputWithIconInput: {
    flex: 1,
    paddingVertical: 12,
    color: '#122620',
  },
  eyeButton: {
    padding: 8,
  },
  eyeIcon: {
    fontSize: 18,
    color: '#555',
  },
  noChapers: {
    textAlign: 'center',
    color: '#999',
    padding: 20,
  },
  errorBox: {
    backgroundColor: '#ffe6e6',
    borderWidth: 1,
    borderColor: '#ff6b6b',
    borderRadius: 10,
    padding: 12,
    marginTop: 10,
  },
  errorText: {
    color: '#c92a2a',
    fontSize: 14,
    marginBottom: 10,
  },
  retryButton: {
    backgroundColor: '#ff6b6b',
    padding: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  qrImage: {
    width: 300,
    height: 300,
    alignSelf: 'center',
    alignSelf: 'center',
    marginVertical: 20,
  },

  upiContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginVertical: 15,
  },

  upiIcon: {
    width: 60,
    height: 60,
  },

  paymentPreview: {
    width: '100%',
    height: 150,
    marginTop: 10,
    borderRadius: 10,
  },

  label: {
    marginTop: 15,
    fontWeight: 'bold',
    color: '#0B3D2E',
  },

  // 💳 PAYMENT CARD STYLES
  paymentCard: {
    backgroundColor: '#fff',
    borderRadius: 15,
    padding: 20,
    marginVertical: 20,
    alignItems: 'center',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },

  paymentTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2F4F1E',
    marginBottom: 15,
  },

  scanText: {
    fontSize: 15,
    fontWeight: '600',
    marginTop: 10,
    color: '#333',
  },

  upiBox: {
    width: '100%',
    marginTop: 15,
    backgroundColor: '#F5F5F5',
    padding: 12,
    borderRadius: 10,
    borderLeftWidth: 4,
    borderLeftColor: '#2F4F1E',
  },

  upiLabel: {
    color: '#666',
    marginBottom: 5,
    fontSize: 12,
    fontWeight: '600',
  },

  upiId: {
    color: '#000',
    fontWeight: 'bold',
    fontSize: 15,
  },

  payButton: {
    backgroundColor: '#2F4F1E',
    marginTop: 20,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 10,
    width: '100%',
    alignItems: 'center',
  },

  payButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },
  paymentContainer: {
    marginTop: 15,
  },

  paymentHeader: {
    backgroundColor: '#0B3D2E',
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
  },

  paymentHeaderTitle: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '800',
  },

  paymentHeaderSubTitle: {
    color: '#d8e6dd',
    marginTop: 4,
  },

  qrCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    elevation: 5,
    marginBottom: 15,
  },

  qrImage: {
    width: 250,
    height: 250,
  },

  scanTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0B3D2E',
    marginTop: 10,
  },

  scanSubtitle: {
    color: '#666',
    marginTop: 5,
  },

  upiCard: {
    backgroundColor: '#F8FAF9',
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: '#E2ECE6',
  },

  upiLabel: {
    color: '#777',
    fontSize: 12,
    marginBottom: 8,
  },

  upiText: {
    color: '#111',
    fontWeight: '700',
    fontSize: 15,
  },

  copyButton: {
    marginTop: 12,
    alignSelf: 'flex-start',
    backgroundColor: '#EAF3ED',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 8,
  },

  copyText: {
    color: '#0B3D2E',
    fontWeight: '700',
  },

  payNowButton: {
    backgroundColor: '#2F4F1E',
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 20,
  },

  payNowText: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 16,
  },
  paymentAccordion: {
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 18,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#E2ECE6',
    elevation: 3,
  },

  paymentAccordionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0B3D2E',
  },

  paymentAccordionSub: {
    color: '#777',
    marginTop: 4,
    fontSize: 13,
  },
  paymentHero: {
    backgroundColor: '#0B3D2E',
    borderRadius: 20,
    padding: 20,
    marginBottom: 15,
  },

  paymentHeroTitle: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '800',
  },

  paymentHeroSub: {
    color: '#DCE8E2',
    marginTop: 5,
  },

  appsContainer: {
    backgroundColor: '#fff',
    borderRadius: 15,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E2ECE6',
    marginBottom: 15,
  },

  appItem: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F1F1',
  },

  appText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0B3D2E',
  },
  amountTitle: {
    fontSize: 16,
    color: '#666',
    marginTop: 10,
  },

  amountValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0B3D2E',
    marginTop: 4,
  },

  totalAmount: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#2F4F1E',
    marginTop: 8,
    marginBottom: 10,
  },
});
